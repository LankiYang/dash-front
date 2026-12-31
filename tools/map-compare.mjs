import {readFileSync,writeFileSync} from 'node:fs'
import {baseZ,depotOffset,radarScale,refills} from '../src/townPlan.js'
const read=name=>readFileSync(name,'utf8')
function image(name){
 const kind=name.endsWith('png')?'png':'jpeg'
 return 'data:image/'+kind+';base64,'+readFileSync('qa/'+name).toString('base64')
}
const shots={}
for(const [id,file] of Object.entries({day:'后横向',before:'前横向',night:'后夜景',vertical:'后全图'}))
 shots[id]=image('俯视校准'+file+'.jpg')
for(const sec of [106,108,110])for(const tag of ['录像','实机'])shots[tag+sec]=image(tag+'雷达'+sec+'.png')
const points=[
 ['蓝方基地',-depotOffset(-1),-baseZ,'#94d9ff'],['红方基地',depotOffset(1),baseZ,'#ffa08a'],
 ['喷泉',0,0],['二楼连廊',-9.2,4.8],['横巷',5,12.75],['横巷',-5,-12.75],['二楼连廊',9.2,-4.8]
]
const measured=refills[0].slice(0,2).map(n=>(n*radarScale).toFixed(1))
writeFileSync('风车小镇-俯视对照.html',read('tools/map-compare.html').replace('/*DATA*/',()=>JSON.stringify({shots,points,measured})))
