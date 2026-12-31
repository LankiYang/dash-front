// One seamless fabric repeat for the insulated work suit. Both the weave
// and the garment UVs are authored here, with no external image dependencies.
import {T,rng} from '../mesh.js'
function fabric(){
 const n=128,texels=new Uint8Array(n*n*4),random=rng(1775)
 const mottles=Array.from({length:64},()=>random()-.5)
 const get=(x,y)=>mottles[(x&7)+8*(y&7)]
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const k=4*(x+n*y),u=x>>4,v=y>>4,a=x/16-u,b=y/16-v
  const fleck=get(u,v)*(1-a)*(1-b)+get(u+1,v)*a*(1-b)+get(u,v+1)*(1-a)*b+get(u+1,v+1)*a*b
  const stitch=((x+y)%4===0?-.12:.017)+((x-y)&4?.052:-.024)
  const lint=random()>.985?.17:0
  const luminance=Math.min(1,.845+stitch+fleck*.16+(random()-.5)*.162+lint)
  texels[k]=luminance*253;texels[k+1]=luminance*254;texels[k+2]=luminance*255;texels[k+3]=255
 }
 const t=new T.DataTexture(texels,n,n)
 t.name='DockTwill'
 t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter
 t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.anisotropy=4
 t.needsUpdate=true
 return t
}
let suit,portrait
function skinShader(mat){
 const m=mat.clone()
 m.vertexShader='#include <skinning_pars_vertex>\n'+m.vertexShader
 .replace('vec4 wp=modelMatrix*vec4(position,1.);',`
   vec3 transformed=position,objectNormal=normal;
   #include <skinbase_vertex>
   #include <skinnormal_vertex>
   #include <skinning_vertex>
   vec4 wp=modelMatrix*vec4(transformed,1.);
  `).replace('mat3(modelMatrix)*normal','mat3(modelMatrix)*objectNormal')
 m.fragmentShader=m.fragmentShader
 .replace('.52+.30*smoothstep(-.33,.18,nl)+.28*max(0.,nl)', '.44+.42*smoothstep(-.43,.30,nl)+.34*max(0.,nl)')
 .replace('vec3(.59,.51,.71)','vec3(.52,.47,.63)')
 .replace('.39+vec3(.085,.129,.21)', '.46+vec3(.04,.075,.15)')
 .replace('rgb*=1.+.47*foil;', 'foil*=metal;rgb*=1.+.28*foil;')
 .replace('hot*(.046+metal*.58)','hot*(.033+metal*.42)')
 .replace('rgb*=.65+.35*smoothstep(.0,.28,nov);','rgb*=.52+.48*smoothstep(.0,.28,nov);')
 return m
}
export function garment(mesh,part){
 const g=mesh.geometry,{position,dye,finish}=g.attributes
 if(part==='head'){
  g.setAttribute('color',dye.clone())
  if(!portrait){portrait=skinShader(mesh.material);portrait.name='Portrait'}
  mesh.material=portrait
  return
 }
 const tex=[]
 for(let i=0;i<position.count;i++){
  const x=position.getX(i),y=position.getY(i),z=position.getZ(i)
  tex.push(3.7*(x+.63*z+y*.14),3.7*(y+.19*z-.14*x))
  if(part==='jacket'&&y>.556&&Math.abs(x)<.112&&z>-.105||part.startsWith('glove')&&y>-.122||part.startsWith('sleeve')&&y<-.207)finish.setX(i,.08)
  let mask=1
  if(part.startsWith('trousers'))mask-=.26*T.MathUtils.smoothstep(y,-.12,.015)
  if(part.startsWith('boot'))mask-=.22*T.MathUtils.smoothstep(y,.008,.053)
  if(part==='jacket'){
   const seam=Math.abs(Math.abs(x)-.109-Math.max(0,y-.3)*.282)
   if(z>.125&&z<.217&&seam<.067)mask-=.28*(1-T.MathUtils.smoothstep(seam,.028,.067))
   if(z<-.13&&z>-.22&&Math.abs(x)<.211)mask*=.71
  }
  dye.setXYZ(i,dye.getX(i)*mask,dye.getY(i)*mask,dye.getZ(i)*mask)
 }
 g.setAttribute('uv',new T.Float32BufferAttribute(tex,2))
 g.setAttribute('color',dye.clone())
 if(!suit){
  suit=skinShader(mesh.material)
  suit.name='Foundry twill'
  suit.uniforms.weave={value:fabric()}
  suit.vertexShader='varying vec2 vThread;\n'+suit.vertexShader.replace('vInk=dye;', 'vThread=uv; vInk=dye;')
  suit.fragmentShader='varying vec2 vThread;uniform sampler2D weave;\n'+suit.fragmentShader.replace('gl_FragColor=vec4(rgb,1.);',`
   float cloth = (1.-vFinish.y)*(1.-smoothstep(.055,.08,vFinish.x));
   vec3 variation = texture2D(weave,vThread).rgb * 1.18;
   gl_FragColor=vec4(rgb*mix(vec3(1.),variation,cloth*.90),1.);`)
 }
 mesh.material=suit
}
