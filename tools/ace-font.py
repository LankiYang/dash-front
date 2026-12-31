"""Build Charge Wings from the game's own vector letters and interface marks.

From the game directory, with fonttools and skia-pathops installed, run
python3 tools/ace-font.py. No source font files are used.
"""
import json
from pathlib import Path
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / '.review/ace/font/packages'))
import pathops
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.cu2quPen import Cu2QuPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.svgLib.path import parse_path
from fontTools.ttLib import TTFont

# Only inspect the original artwork from the two local drawing modules.
script = """
import fs from 'node:fs'
globalThis.Path2D=class {constructor(d){this.d=d}}
const read=(file,code)=>import('data:text/javascript;base64,'+Buffer.from(fs.readFileSync(file,'utf8')+'\\n'+code).toString('base64'))
const {letters}=await read('src/aceType.js','export {letters}')
const {shapes,width,outlines}=await read('src/aceMarks.js','export {shapes,width,outlines}')
console.log(JSON.stringify({han:[...letters],digits:Object.entries(shapes).map(([c,p])=>[c,p.d,width(c)]),icons:Object.entries(outlines).map(([name,p])=>[name,p.d])}))
"""
data=json.loads(subprocess.check_output(['node','--input-type=module','-e',script],cwd=ROOT))
em,asc,desc=2000,1760,-240
font=FontBuilder(em,isTTF=True)
glyphs,metrics,cmap={},{},{}
def add(ch,path,width,name=None):
    name=name or ('uni%04X'%ord(ch))
    # Winding union removes stroke intersections. Icon and digit counters
    # follow the canvas even-odd rule before conversion to TrueType contours.
    pen=TTGlyphPen(None)
    if path is not None:
        shape=pathops.simplify(path,clockwise=True)
        shape.draw(Cu2QuPen(pen,1.0))
    g=pen.glyph()
    g.recalcBounds({})
    glyphs[name]=g
    metrics[name]=(width,g.xMin)
    if ch:
        cmap[ord(ch)]=name

def svg(d,transform):
    path=pathops.Path()
    path.fillType=pathops.FillType.EVEN_ODD
    parse_path(d,TransformPen(path.getPen(),transform))
    return path

add(None,svg('M150 0H1850V1700H150ZM300 150H1700V1550H300Z',(1,0,0,1,0,-90)),em,'.notdef')
add(' ',None,675,'space')
add('　',None,em)
for ch,contours in data['han']:
    path=pathops.Path()
    for edge in contours:
        path.moveTo(1000+20*edge[0][0],760-20*edge[0][1])
        for x,y in edge[1:]:
            path.lineTo(1000+20*x,760-20*y)
        path.close()
    add(ch,path,em)
for ch,d,width in data['digits']:
    add(ch,svg(d,(25,0,-3.45,-25,138,asc)),25*width)
for j,(name,d) in enumerate(data['icons']):
    add(chr(0xE000+j),svg(d,(45,0,0,-45,1000,760)),em,'mark.'+name)

font.setupGlyphOrder(list(glyphs))
font.setupCharacterMap(cmap)
font.setupGlyf(glyphs)
font.setupHorizontalMetrics(metrics)
font.setupHorizontalHeader(ascent=asc,descent=desc,lineGap=0)
font.setupNameTable({
    'familyName':'Charge Wings','styleName':'Regular',
    'uniqueFontIdentifier':'1.000;CHWG;ChargeWings-Regular',
    'fullName':'Charge Wings','psName':'ChargeWings-Regular',
    'version':'Version 1.000','typographicFamily':'Charge Wings',
    'typographicSubfamily':'Regular',
})
for key,value in [(1,'冲锋飞翼体'),(2,'常规'),(4,'冲锋飞翼体'),(16,'冲锋飞翼体'),(17,'常规')]:
    font.font['name'].setName(value,key,3,1,0x0804)
font.setupOS2(sTypoAscender=asc,sTypoDescender=desc,sTypoLineGap=0,
             usWinAscent=1900,usWinDescent=365,usWeightClass=400,fsType=0,
             sCapHeight=asc,sxHeight=1260,achVendID='CHWG',fsSelection=0x40)
font.setupPost()
font.setupMaxp()
out=ROOT/'art/ChargeWings.ttf'
font.save(out)
check=TTFont(out)
assert len(check.getBestCmap())==len(cmap)
assert all(check['glyf'][name].numberOfContours>0 for i,name in cmap.items() if i not in (32,12288))
print('Han:',len(data['han']), 'other marks:',len(data['digits']),'icons:',len(data['icons']),'bytes:',out.stat().st_size)
print(''.join(ch for ch,_ in data['han']))
print(' '.join('%04X=%s'%(0xe000+i,k) for i,(k,d) in enumerate(data['icons'])))
