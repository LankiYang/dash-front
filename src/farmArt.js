import * as T from 'three'
import stream from '../art/farm/scene.bin'
import plants from '../art/farm/et_plant01_d.webp'
import water from '../art/farm/et_fx_water_d.webp'
import props from '../art/farm/et_object01_d.webp'
import brick from '../art/farm/et_build_b02_d.webp'
import slate from '../art/farm/et_build_b01_d.webp'
import timber from '../art/farm/et_build_gp01_d.webp'
import depot from '../art/farm/et_car01_d.webp'
import glass from '../art/farm/et_car01_glass_d.webp'
import pool from '../art/farm/et_fountain_d.webp'
import trunks from '../art/farm/et_trunk01_d.webp'
import carts from '../art/farm/et13_payload_d.webp'
import tracks from '../art/farm/et5_train02_d.webp'
import crates from '../art/farm/et_woodbox_d.webp'
import sky from '../art/farm/et_sky02_d.webp'
import leaves from '../art/farm/et_leaf01_d.webp'
import light from '../art/farm/et02_lp_all.webp'
import terrain from '../art/farm/et02_terrain_c.webp'
import grain from '../art/farm/et02_terrain01_d.webp'
import mask from '../art/farm/et02_terrain01_m.webp'
import rock from '../art/farm/et03_terrain02_d.webp'

const image={0:plants,1:water,2:props,8:brick,9:slate,10:timber,11:depot,12:glass,13:pool,14:terrain,15:terrain,16:trunks,18:carts,19:tracks,20:crates,21:sky,22:leaves}
const vertexShader=`
 attribute vec2 uvLight;
 varying vec2 decal,baked;
 varying float distanceToEye;
 void main(){
  decal=uv;baked=uvLight;
  vec4 view=modelViewMatrix*vec4(position,1.);
  #ifdef TREE
   view.xy+=(uvLight-vec2(.5))*vec2(1.85,-1.78);
   decal=vec2(uv.x,uv.y-2.);
  #endif
  distanceToEye=length(view.xyz);
  gl_Position=projectionMatrix*view;
 }`
// The cached colours are authored for a gamma-space light map pass.
const fragmentShader=`
 uniform sampler2D baseMap,lightMap,detailMap,blendMap;
 uniform float night;
 varying vec2 decal,baked;
 varying float distanceToEye;
 void main(){
  vec4 tile=texture2D(baseMap,decal);
  vec3 rgb=tile.rgb;
  float alpha=1.;
  #ifdef CUTOUT
   if(tile.a<.38)discard;
  #endif
  #ifdef TRANSPARENT
   alpha=tile.a;
  #endif
  #ifdef GROUND
   vec4 m=texture2D(blendMap,decal);
   vec4 d=vec4(texture2D(detailMap,decal*80.).rg,texture2D(detailMap,decal*150.).b,texture2D(detailMap,decal*50.).a);
   float detail=dot(m,d)/max(.05,dot(m,vec4(1.)));
   rgb*=clamp(.72+detail*1.15,.74,1.36);
  #endif
  #ifdef LIT
   vec3 lm=texture2D(lightMap,baked).rgb;
   #ifdef GROUND
    rgb*=.52+lm*.88;
   #else
    rgb*=.49+lm*1.32;
   #endif
  #endif
  #ifndef SKY
   rgb*=mix(vec3(1.09,1.055,1.035),vec3(.48,.57,.82),night);
   rgb=mix(rgb,mix(vec3(.89,.8,.86),vec3(.18,.24,.4),night),smoothstep(50.,195.,distanceToEye)*.77);
  #endif
  gl_FragColor=vec4(rgb,alpha);
 }`
export function buildFarmArt(parent){
 const loader=new T.TextureLoader(),textures=new Map(),night={value:0}
 const read=url=>{
  if(!textures.has(url)){
   const tex=loader.load(url)
   tex.flipY=false
   tex.wrapS=tex.wrapT=T.RepeatWrapping
   tex.anisotropy=4
   if(url===light||url===terrain||url===mask||url===sky||url===leaves){
    tex.wrapS=tex.wrapT=T.ClampToEdgeWrapping
    if(url===sky)tex.wrapS=T.RepeatWrapping
   }
   textures.set(url,tex)
  }
  return textures.get(url)
 }
 const data=new DataView(stream.buffer,stream.byteOffset,stream.byteLength)
 let p=0
 while(p<stream.length){
  const id=data.getUint16(p,true),scale=data.getUint16(p+2,true),n=data.getUint32(p+4,true),count=data.getUint32(p+8,true)*3
  p+=12
  const xyz=new Float32Array(n*3),uv=new Float32Array(n*2),lm=new Float32Array(n*2)
  for(let i=0;i<n;i++,p+=14){
   for(let j=0;j<3;j++)xyz[3*i+j]=data.getInt16(p+2*j,true)/scale
   for(let j=0;j<2;j++){
    uv[2*i+j]=T.DataUtils.fromHalfFloat(data.getUint16(p+6+2*j,true))
    lm[2*i+j]=T.DataUtils.fromHalfFloat(data.getUint16(p+10+2*j,true))
   }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.BufferAttribute(xyz,3))
  geo.setAttribute('uv',new T.BufferAttribute(uv,2))
  geo.setAttribute('uvLight',new T.BufferAttribute(lm,2))
  geo.setIndex(new T.BufferAttribute(new Uint16Array(stream.buffer,stream.byteOffset+p,count),1))
  p+=count*2
  const defines={},transparent=id===1||id===12
  if(id===0||id===22)defines.CUTOUT=1
  if(id===22)defines.TREE=1
  if(id===21)defines.SKY=1
  if(id===14||id===15)defines.GROUND=1
  if(id>=2&&id<=20&&!transparent)defines.LIT=1
  if(transparent)defines.TRANSPARENT=1
  const mat=new T.ShaderMaterial({vertexShader,fragmentShader,defines,
   side:T.DoubleSide,transparent,depthWrite:!transparent&&id!==21,
   uniforms:{baseMap:{value:read(image[id])},lightMap:{value:read(light)},night,
    detailMap:{value:read(id===15?rock:grain)},blendMap:{value:read(mask)}}})
  const mesh=new T.Mesh(geo,mat)
  mesh.name='Farm_'+id
  if(id===21){parent.userData.sky=mesh;mesh.renderOrder=-100;mesh.frustumCulled=false}
  parent.add(mesh)
 }
 parent.userData.night=on=>{night.value=Number(!!on)}
 return parent
}
