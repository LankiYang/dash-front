"""Offline DDS conversion. Read named material files only, from the supplied ZIP."""
from io import BytesIO
from pathlib import Path
from zipfile import ZipFile
from struct import pack
from sys import argv
from PIL import Image,ImageFilter,ImageChops
root=Path(__file__).resolve().parent.parent
out=root/'art'/'farm'
out.mkdir(parents=True,exist_ok=True)
source=ZipFile(argv[1])
def read(name):
    filenames=[f for f in source.namelist() if f.endswith('/'+name+'.dds')]
    if not filenames: raise ValueError(name)
    data=source.read(filenames[0])
    if data[:4]!=b'DDS ':raise ValueError(name)
    return data

def texture(name):
    data=read(name)
    image=Image.open(BytesIO(data));image.load()
    if name=='et_build_b01_d':
        # The DXT block grid is disrupted after row 404 in the high level.
        # The second level is intact enough to restore the lower section.
        # Its block offset was matched against the clean upper two panels.
        header=data[:12]+pack('<II',512,512)+data[20:128]
        mip=Image.open(BytesIO(header+data[524416+8266:])).convert('RGB')
        median=mip.filter(ImageFilter.MedianFilter(5))
        d=ImageChops.difference(mip,median)
        r,g,b=d.split()
        tint=ImageChops.lighter(r,ImageChops.lighter(g,b))
        mip=Image.composite(median,mip,tint.point(lambda t: max(0,min(255,(t-12)*8))))
        image=image.convert('RGB')
        image.paste(mip.resize((1024,1024),Image.Resampling.LANCZOS).crop((0,404,1024,1024)),(0,404))
    return image
names='et_plant01_d et_fx_water_d et_object01_d et_build_b02_d et_build_b01_d et_build_gp01_d et_car01_d et_car01_glass_d et_fountain_d et_trunk01_d et13_payload_d et5_train02_d et_woodbox_d et_sky02_d et_leaf01_d et02_lp_all et02_terrain_c et02_terrain01_d et02_terrain01_m et03_terrain02_d'.split()
for name in names:
    im=texture(name)
    if name=='et_fx_water_d':
        # A damaged horizontal band is filled with undamaged caustic detail
        # from a second region of this same tile.
        im.paste(im.crop((0,32,256,72)),(0,119))
    if name=='et_woodbox_d': im=im.resize((1024,1024),Image.Resampling.LANCZOS)
    if name in ('et02_terrain01_d','et03_terrain02_d','et02_terrain01_m'):
        # Terrain channels are data, not RGBA artwork. Preserve RGB where A=0.
        im.save(out/(name+'.webp'),lossless=True,exact=True,method=3)
    else:
        im.save(out/(name+'.webp'),quality=95 if name in ('et02_lp_all','et02_terrain_c') else 90,method=4)
    print(name,im.size)
