import {normalizeRecord,owned,recordKey} from './record.js'
import {normalizeLockers,armoryKey} from './armory.js'
import {canPlay} from './rules.js'

const previousKey='dcf-career-previous-v1'
const signature='dash-front/career/1'
export const maxBytes=65536
// Never include local audio, control layout, party identifiers or draft edits.
// Use the same field lists and ownership checks as a normal game startup.
function snapshot(account,boxes,time){
 const record=normalizeRecord(account)
 const armory=normalizeLockers(boxes,(i,j)=>owned(record,i,j))
 return {format:signature,time,record,armory}
}
export function saveCareer(account,boxes,time=new Date().toISOString()){
 return JSON.stringify(snapshot(account,boxes,time))
}
function matches(a,b){
 if(a===b)return typeof a!=='number'||Number.isSafeInteger(a)&&a>=0&&a<=9999999999
 if(!a||!b||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)!==Array.isArray(b))return false
 const keys=Object.keys(b)
 return keys.length===Object.keys(a).length&&keys.every(k=>Object.hasOwn(a,k)&&matches(a[k],b[k]))
}
export function parseCareer(raw){
 if(typeof raw!=='string'||raw.length>maxBytes)return null
 try{
  const file=JSON.parse(raw)
  if(file?.format!==signature||typeof file.time!=='string'||new Date(file.time).toISOString()!==file.time)return null
  const clean=snapshot(file.record,file.armory,file.time)
  const r=clean.record
  if(!matches(file,clean)||r.wins>r.matches||r.recent.length>r.matches||
     r.recent.some(item=>typeof item.map!=='string'||typeof item.mode!=='string'||!canPlay(item.mode,item.map)))return null
  return clean
 }catch{return null}
}
export function previousCareer(){
 try{return parseCareer(localStorage.getItem(previousKey))}catch{return null}
}
export function replaceCareer(account,boxes,incoming,store=globalThis.localStorage){
 // Keep one previous slot. If any write fails, revert just the keys written
 // by this transaction. The caller changes the live game only on success.
 const clean=parseCareer(JSON.stringify(incoming))
 if(!clean)throw Error('invalid save')
 const old=saveCareer(account,boxes)
 if(!parseCareer(old))throw Error('invalid original')
 const changes=[[previousKey,old],[armoryKey,JSON.stringify(clean.armory)],[recordKey,JSON.stringify(clean.record)]]
 const rollback=[]
 try{
  for(const [key,value] of changes){
   const last=store.getItem(key)
   store.setItem(key,value)
   rollback.push([key,last])
  }
 }catch(e){
  for(const [key,last] of rollback.reverse()){
   if(last==null)store.removeItem(key)
   else store.setItem(key,last)
  }
  throw e
 }
 return clean
}
