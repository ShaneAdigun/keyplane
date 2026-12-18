"""Build the standalone offline document with Python 3. Run in the project directory."""
import json, gzip, base64, pathlib, zipfile, re
from pathlib import Path
src = Path("src")
out = Path("Keyplane.html")
archive = Path("vendor/via-keyboards.zip")
# The original, unmodified layout archive is included with the source.
# https://github.com/the-via/keyboards/archive/9a9b0e35ebf2987eea28e195108d9c30ca495a32.zip
def geometry(keymap, rows, cols):
    result, used = [], set()
    y = 0
    for line in keymap:
        if not isinstance(line,list):continue
        x=0
        w=h=1
        for item in line:
            if isinstance(item,dict):
                if item.get('r'):return []
                x+=item.get("x",0)
                y+=item.get("y",0)
                w=item.get("w",w)
                h=item.get("h",h)
                continue
            fields=item.split("\n")
            m=re.fullmatch(r'(\d+),\s*(\d+)',fields[0].strip())
            option=fields[3].strip() if len(fields)>3 else ''
            if m and (not option or option.endswith(',0')) and not any(f.startswith('e') for f in fields[1:]):
                r,c=map(int,m.groups())
                k=r*cols+c
                if 0<=r<rows and 0<=c<cols and k not in used:
                    for _,a,b,i,j in result:
                        if x<a+i-.01 and x+w>a+.01 and y<b+j-.01 and y+h>b+.01:return []
                    result.append([k,x,y,w,h])
                    used.add(k)
            x+=w
            w=h=1
        y+=1
    if len(result)<rows*cols*.45:return []
    return result
db={}
with zipfile.ZipFile(archive) as via:
    for file in sorted(via.namelist()):
        if not file.endswith(".json") or file.split('/')[1] not in ('src','v3'):continue
        d=json.loads(via.read(file))
        vid,pid=[int(str(d[k]),16) for k in ('vendorId','productId')]
        rows,cols=[int(d['matrix'][k]) for k in ('rows','cols')]
        keys=geometry(d['layouts']['keymap'],rows,cols)
        custom=[k['name'] for k in d.get("customKeycodes",[]) if isinstance(k,dict) and 'name' in k]
        db.setdefault(f'{vid:04X}:{pid:04X}',{})[file.split('/')[1]]=[d['name'],rows,cols,keys,custom]
# YMDK publishes two Melody96 RGB revisions with different USB vendor IDs.
for source,expected in [('Melody96-RGB.json','45D4:6060'),('vendor/Melody96-legacy.json','4D54:6060')]:
    d=json.loads(Path(source).read_text())
    uid=':'.join(f'{int(d[k],16):04X}' for k in ('vendorId','productId'))
    assert uid==expected and d['matrix']=={'rows':12,'cols':9}
    keys=geometry(d['layouts']['keymap'],12,9)
    assert len(keys)==100 and len({key[0] for key in keys})==100
    db[uid]={'v3':['Melody96 RGB',12,9,keys,[]]}
data=base64.b64encode(gzip.compress(json.dumps(db,separators=(',',':')).encode(),mtime=0)).decode()
html=(src/'index.html').read_text()
for item in ('style.css','protocol.js','layout.js','app.js'):
    html=html.replace('@@'+item+'@@',(src/item).read_text())
html=html.replace('@@database@@',data).replace('@@license@@',Path('LICENSE').read_text().replace('&','&amp;').replace('<','&lt;'))
out.write_text(html)
print(len(db),'USB IDs,',sum(bool(list(d.values())[-1][3]) for d in db.values()),'default geometries,',out.stat().st_size,'bytes')

# Bundle only the standalone app, its guide, license, and the current RGB layout.
dist = Path('build/Keyplane-Windows.zip')
dist.parent.mkdir(exist_ok=True)
with zipfile.ZipFile(dist, 'w', compression=zipfile.ZIP_DEFLATED) as package:
    for asset in (out, 'README.txt', 'LICENSE', 'Melody96-RGB.json'):
        package.write(asset)
print('Windows download', dist)
