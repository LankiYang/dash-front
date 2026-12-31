// Level 3 QuickLZ stream used by the scene caches. Read only the packed
// byte array, never load a game executable or evaluate any level scripts.
export function unpack(data,at=24,limit=Infinity){
 const head=data[at],packed=data.readUInt32LE(at+1),size=data.readUInt32LE(at+5)
 if((head&15)!==15||size>32*1024*1024||packed>data.length-at)throw Error('Unexpected level cache header')
 const out=Buffer.alloc(size)
 let i=at+9,j=0,flags=1
 while(j<Math.min(size,limit)){
  if(flags===1){flags=data.readUInt32LE(i);i+=4}
  if(flags&1){
   const b=data[i]|data[i+1]<<8|data[i+2]<<16|data[i+3]<<24
   let offset,count
   if(!(b&3)){offset=(b&255)>>>2;count=3;i++}
   else if(!(b&2)){offset=(b&65535)>>>2;count=3;i+=2}
   else if(!(b&1)){offset=(b&65535)>>>6;count=3+((b>>>2)&15);i+=2}
   else if((b&127)!==3){offset=(b>>>7)&131071;count=2+((b>>>2)&31);i+=3}
   else{offset=b>>>15;count=3+((b>>>7)&255);i+=4}
   if(!offset||offset>j||count+j>size)throw Error('Invalid match at '+i+' '+j+' '+offset+' '+count)
   for(let k=0;k<count;k++){out[j]=out[j-offset];j++}
  }else out[j++]=data[i++]
  flags>>>=1
 }
 if(i>at+packed)throw Error('Truncated input')
 return out.subarray(0,j)
}
