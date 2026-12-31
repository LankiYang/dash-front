// A lobby song is selected by the player and held in this browser only.
// No login, upload, remote fetch, built-in replacement or network playback.
import {stopSong,useSong,unlock} from './audio.js'
const store='lobby',id='selection'
async function selection(action,value){
 const db=await new Promise((resolve,reject)=>{
  const q=indexedDB.open('dcf-local-audio',1)
  q.onupgradeneeded=()=>q.result.createObjectStore(store)
  q.onerror=()=>reject(q.error)
  q.onblocked=()=>reject(Error('busy'))
  q.onsuccess=()=>resolve(q.result)
 })
 try{
  return await new Promise((resolve,reject)=>{
   const t=db.transaction(store,action==='get'?'readonly':'readwrite')
   const table=t.objectStore(store)
   const q=action==='get'?table.get(id):action==='put'?table.put(value,id):table.delete(id)
   t.oncomplete=()=>resolve(q.result)
   t.onabort=t.onerror=()=>reject(t.error)
  })
 }finally{db.close()}
}
export function lobbyTrack(ui,save){
 let version=0
 const input=document.createElement('input')
 input.type='file';input.accept='audio/*,.mp3,.ogg,.wav,.m4a,.flac'
 input.hidden=true;input.id='lobby-file'
 document.body.append(input)
 selection('get').then(file=>{
  if(version||!file?.data)return
  ui.song=file.name;useSong(file.data,()=>{ui.song='';ui.music=false;ui.trackNotice='音频无法播放，请重新导入'})
 }).catch(()=>{})
 input.onchange=async()=>{
  const f=input.files?.[0]
  if(!f)return
  input.value=''
  const n=++version
  ui.trackNotice='正在读取音频'
  unlock()
  try{
   const bytes=await f.arrayBuffer()
   if(n!==version)return
   const playable=await useSong(bytes,null,true)
   if(n!==version||!playable)return
   ui.trackNotice='';ui.song=f.name;ui.sound=ui.music=true
   if(!ui.musicLevel)ui.musicLevel=.45
   save()
   try{await selection('put',{name:f.name,data:bytes})}catch{ui.trackNotice='只在本次打开时播放'}
  }catch{if(version===n)ui.trackNotice='无法播放，请换音频文件'}
 }
 return {
  open(){ui.trackNotice='';input.click()},
  forget(){
   version++;stopSong();ui.song='';ui.trackNotice='';ui.music=false;save()
   selection('delete').catch(()=>{ui.trackNotice='已停止，本机记录未能删除'})
  }
 }
}
