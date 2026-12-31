// A compact, versioned kit description for manual entry or clipboard sharing.
// No player name, account state, earnings or unlocks are included. The final
// character catches typos. The format conveys choices, never proof of ownership.
import {inventory} from './armory.js'
import {roles} from './loadout.js'
import {families,starFor} from './workshop.js'
import {owned} from './record.js'
const abc='23456789ABCDEFGHJKLMNPQRSTUVWXYZ'
const bases=[7,2,2,2,6,5,5,4,4,4,4,4,4,4]
const check=s=>abc[[...s].reduce((n,c)=>(n*5+abc.indexOf(c))%32,7)]
export function packCode(role,items,fit){
 const digits=[role,...items,...fit]
 if(digits.length!==bases.length||digits.some((n,i)=>!Number.isInteger(n)||n<0||n>=bases[i]))return ''
 let id=digits.reduce((sum,n,j)=>sum*bases[j]+n,0)
 let str=''
 for(let j=0;j<6;j++){str=abc[id%32]+str;id=Math.floor(id/32)}
 return 'D'+str.slice(0,3)+'-'+str.slice(3)+check(str)
}
export function readCode(key){
 const s=String(key||'').normalize('NFKC').toUpperCase().replace(/[\s-]/g,'')
 if(s.length!==8||s[0]!=='D'||[...s].some(c=>!abc.includes(c))||check(s.slice(1,7))!==s[7])return null
 let n=0
 for(const c of s.slice(1,7))n=n*32+abc.indexOf(c)
 const digits=[]
 for(let j=bases.length-1;j>=0;j--){
  digits.unshift(n%bases[j]);n=Math.floor(n/bases[j])
 }
 return n?null:{role:digits[0],items:digits.slice(1,7),fit:digits.slice(7)}
}
export function receiveCode(account,key){
 const a=readCode(key)
 if(!a)return null
 const skipped=[],options=inventory(a.role)
 for(const [j,n] of a.items.entries())if(!owned(account,j,n)){
  skipped.push(options[j][n].name);a.items[j]=0
 }
 if(a.fit[6]&&!starFor(account,a.role,a.items[0])){
  skipped.push('一星配件');a.fit[6]=0
 }
 return {...a,skipped}
}
export function previewCode(d,a,box){
 d.tab='locker';d.role=a.role;d.box=box;d.slot=0
 d.inventory[a.role][box]=a.items.slice()
 d.inserts[a.role][box]=a.fit.slice()
 d.dirty=true
 d.tip=a.skipped.length?'未解锁项已用基础配置代替':'已载入方案 '+(box?'B':'A')+' · 确认装备后保存'
}
export function describeKit(a){
 const opts=inventory(a.role)
 const pieces=families.slice(1).map((f,i)=>[f.name,a.fit.slice(0,6).filter(id=>id===i+1).length])
 const lines=pieces.filter(([,n])=>n).map(([t,n])=>t+' ×'+n)
 return [roles[a.role],...a.items.slice(0,2).map((n,j)=>opts[j][n].name),...lines].join(' · ')
}
