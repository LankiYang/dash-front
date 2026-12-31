// Usage: node tools/farm-convert.mjs /path/to/Final-Combat-Level02-Golden-Farm.zip
// Run tools/farm-texture.py separately with the same argument for the maps.
import {execFileSync} from 'node:child_process'
import {mkdirSync,writeFileSync} from 'node:fs'
import {unpack} from './physics-cache.mjs'
const raw=execFileSync('unzip',['-p',process.argv[2],'Final-Combat-Level02/mesh/scene/level2/scene.mesh.cache'],{maxBuffer:8<<20})
// The supplied cache contains one inserted directory sector. All of its
// bytes are skipped. Only the final quad index buffer extends beyond EOF.
if(raw.length!==4061685||raw.readUInt32LE(1269760)!==0x8006f001)throw Error('Expected Level02 Golden Farm cache')
const src=Buffer.concat([raw.subarray(0,1269760),raw.subarray(1273856)])
src.writeUInt32LE(src.length-24,25)
src.writeUInt32LE(11789030,29)
const b=unpack(src)
const starts=[36,1211451,1246199,...[3913560,3916493,3919426,3929783,3966436,3967049,4994991,5810141,6860709,8122775,8123641,8263789,8617952,9066135,10312653,10323747,10776857,11493233,11579383,11614686].map(n=>n-8181)]
const groups=[]
for(const [id,p] of starts.entries()){
 const t=b.readUInt32LE(p),v=b.readUInt32LE(p+4),base=p+25,index=base+v*52+4
 if(b.readUInt32LE(p+21)!==v*52||b.readUInt32LE(index-4)!==t*12||v>65535)throw Error('Invalid geometry '+id)
 if(!b[p+20]||id===17)continue // non-rendered blockers and absent glow-ray texture
 const a=Buffer.alloc(12+14*v+6*t)
 const factor=id===21?64:id===14||id===15?128:256
 a.writeUInt16LE(id,0);a.writeUInt16LE(factor,2);a.writeUInt32LE(v,4);a.writeUInt32LE(t,8)
 for(let j=0;j<v;j++){
  const q=base+52*j,to=12+14*j
  for(let k=0;k<3;k++)a.writeInt16LE(Math.round((k===1?1:-1)*b.readFloatLE(q+k*4)*factor),to+k*2)
  b.copy(a,to+6,q+36,q+44)
 }
 for(let j=0;j<t*3;j++){
  const off=index+4*j
  let k=0
  if(off+4<=b.length)k=b.readUInt32LE(off)
  if(id===22){
   const quad=4*Math.floor(j/6)+[3,0,2,1,3,2][j%6]
   if(off+4<=b.length&&k!==quad)throw Error('Unexpected billboard layout at '+j)
   k=quad
  }
  if(k>=v||id!==22&&off+4>b.length)throw Error('Out of bounds '+id)
  a.writeUInt16LE(k,12+14*v+2*j)
 }
 groups.push(a)
 console.log(id,v,t,b.subarray(index+t*12,starts[id+1]||b.length).toString('latin1').match(/et[\w_]+\.dds/)?.[0])
}
mkdirSync('art/farm',{recursive:true})
writeFileSync('art/farm/scene.bin',Buffer.concat(groups))
